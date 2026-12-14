
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.DataAccess.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.DataAccess.Repositories;

public class BlogPostRepository : IBlogPostRepository
{
    // A search must be more alike its closest words than this, from 0 to 1, to count as a typo.
    // Lower values match different words: "react" scores exactly 0.5 against "Reading".
    private const double TypoSimilarityThreshold = 0.5;

    // Posts scoring below these, from 0 to 1, are not related. The two scores are on
    // different scales: gemini-embedding-2 gives even unrelated posts about 0.65, so the
    // first must be retuned if the model changes.
    private const double MeaningSimilarityThreshold = 0.75;
    private const double WordSimilarityThreshold = 0.15;

    private readonly AppDbContext _context;

    public BlogPostRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<BlogPost>> GetAllAsync()
    {
        return await _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking()
            .OrderByDescending(post => post.CreatedAt)
            .ToListAsync();
    }

    public async Task<(IReadOnlyList<BlogPost> Posts, int TotalCount)> GetPageAsync(
        int skip,
        int take,
        string? searchTerm,
        bool oldestFirst)
    {
        IQueryable<BlogPost> query = _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking();

        var search = searchTerm?.Trim();
        if (string.IsNullOrEmpty(search))
        {
            return (
                await OrderByDate(query, oldestFirst).Skip(skip).Take(take).ToListAsync(),
                await query.CountAsync());
        }

        var matches = FindFullTextMatches(search);
        var totalCount = await matches.CountAsync();
        if (totalCount == 0)
        {
            matches = FindSimilarMatches(search);
            totalCount = await matches.CountAsync();
        }

        var orderedPosts = OrderByDate(
            query.Where(post => matches.Contains(post.Id)),
            oldestFirst);

        return (
            await orderedPosts.Skip(skip).Take(take).ToListAsync(),
            totalCount);
    }

    private static IQueryable<BlogPost> OrderByDate(
        IQueryable<BlogPost> posts,
        bool oldestFirst)
    {
        return oldestFirst
            ? posts.OrderBy(post => post.CreatedAt).ThenBy(post => post.Id)
            : posts.OrderByDescending(post => post.CreatedAt)
                .ThenByDescending(post => post.Id);
    }

    /// <summary>
    /// Finds the IDs of posts containing every search word. The last word also matches as
    /// a prefix (":*"), because the reader may still be typing it. The 'simple' query finds
    /// author names that 'english' ignores as stop words, which leave its query null.
    /// </summary>
    private IQueryable<Guid> FindFullTextMatches(string search)
    {
        return _context.Database.SqlQuery<Guid>(
            $"""
            SELECT p."Id" AS "Value"
            FROM "BlogPosts" p
            CROSS JOIN (
                SELECT coalesce(terms.english || terms.simple, terms.simple) AS query
                FROM (
                    SELECT
                        (nullif(plainto_tsquery('english', {search})::text, '') || ':*')::tsquery AS english,
                        (nullif(plainto_tsquery('simple', {search})::text, '') || ':*')::tsquery AS simple
                ) terms
            ) search
            WHERE p."SearchVector" @@ search.query
            """);
    }

    /// <summary>
    /// Finds the IDs of posts whose title or author resembles the search, to tolerate
    /// typos. Content is left out, as comparing whole stories is slow and matches too loosely.
    /// </summary>
    private IQueryable<Guid> FindSimilarMatches(string search)
    {
        return _context.Database.SqlQuery<Guid>(
            $"""
            SELECT p."Id" AS "Value"
            FROM "BlogPosts" p
            LEFT JOIN "AspNetUsers" u ON u."Id" = p."UserId"
            WHERE greatest(
                word_similarity({search}, p."Title"),
                word_similarity({search}, u."FirstName"))::float8 > {TypoSimilarityThreshold}
            """);
    }

    public async Task<BlogPost?> GetByIdAsync(Guid id)
    {
        return await _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(post => post.Id == id);
    }

    public async Task<IReadOnlyList<BlogPost>> GetRelatedAsync(Guid id, int take)
    {
        var hasEmbedding = await _context.Database.SqlQuery<bool>(
            $"""
            SELECT EXISTS (
                SELECT 1 FROM "BlogPostEmbeddings" WHERE "PostId" = {id}) AS "Value"
            """)
            .SingleAsync();

        var relatedIds = await (hasEmbedding
            ? FindPostsWithSimilarMeaning(id, take)
            : FindPostsWithSimilarWords(id, take))
            .ToListAsync();

        var posts = await _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking()
            .Where(post => relatedIds.Contains(post.Id))
            .ToListAsync();

        return posts.OrderBy(post => relatedIds.IndexOf(post.Id)).ToList();
    }

    /// <summary>
    /// Finds posts whose embeddings are closest. This compares every post, which is exact
    /// and fast for thousands of them. Beyond that, add an HNSW index.
    /// </summary>
    private IQueryable<Guid> FindPostsWithSimilarMeaning(Guid id, int take)
    {
        return _context.Database.SqlQuery<Guid>(
            $"""
            SELECT other."PostId" AS "Value"
            FROM "BlogPostEmbeddings" source
            JOIN "BlogPostEmbeddings" other
                ON other."Model" = source."Model" AND other."PostId" <> source."PostId"
            WHERE source."PostId" = {id}
                AND 1 - (other."Embedding" <=> source."Embedding") >= {MeaningSimilarityThreshold}
            ORDER BY other."Embedding" <=> source."Embedding"
            LIMIT {take}
            """);
    }

    /// <summary>
    /// Finds posts sharing the most distinctive words, for posts not embedded yet. This is
    /// TF-IDF cosine similarity: rarer words count for more, as do words in the title.
    /// Weights 'a' and 'c' are the title and content, which leaves out the author.
    /// </summary>
    private IQueryable<Guid> FindPostsWithSimilarWords(Guid id, int take)
    {
        return _context.Database.SqlQuery<Guid>(
            $$"""
            WITH words AS (
                SELECT
                    p."Id",
                    word.lexeme,
                    (1 + ln(cardinality(word.positions)))
                        * CASE WHEN 'A' = ANY(word.weights) THEN 3 ELSE 1 END AS frequency
                FROM "BlogPosts" p
                CROSS JOIN LATERAL unnest(ts_filter(p."SearchVector", '{a,c}')) word
            ),
            rarity AS (
                SELECT
                    lexeme,
                    ln((SELECT count(*) FROM "BlogPosts")::float8 / count(*)) AS rarity
                FROM words
                GROUP BY lexeme
            ),
            scored AS (
                SELECT "Id", lexeme, frequency * rarity AS score
                FROM words
                JOIN rarity USING (lexeme)
            ),
            lengths AS (
                SELECT "Id", sqrt(sum(score * score)) AS length
                FROM scored
                GROUP BY "Id"
            ),
            similarities AS (
                SELECT
                    other."Id",
                    sum(source.score * other.score)
                        / nullif(max(source_length.length) * max(other_length.length), 0)
                        AS similarity
                FROM scored source
                JOIN scored other
                    ON other.lexeme = source.lexeme AND other."Id" <> source."Id"
                JOIN lengths source_length ON source_length."Id" = source."Id"
                JOIN lengths other_length ON other_length."Id" = other."Id"
                WHERE source."Id" = {{id}}
                GROUP BY other."Id"
            )
            SELECT "Id" AS "Value"
            FROM similarities
            WHERE similarity >= {{WordSimilarityThreshold}}
            ORDER BY similarity DESC, "Id"
            LIMIT {{take}}
            """);
    }

    public async Task<BlogPost?> GetByIdForUserAsync(
        Guid id,
        string userId)
    {
        return await _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(post =>
                post.Id == id && post.UserId == userId);
    }

    public async Task<BlogPost> CreateAsync(BlogPost blogPost)
    {
        _context.BlogPosts.Add(blogPost);

        await _context.SaveChangesAsync();

        return await _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking()
            .FirstAsync(post => post.Id == blogPost.Id);
    }

    public async Task<BlogPost?> UpdateAsync(
        BlogPost blogPost,
        string userId)
    {
        var existingPost = await _context.BlogPosts
            .Include(post => post.User)
            .FirstOrDefaultAsync(post =>
                post.Id == blogPost.Id && post.UserId == userId);

        if (existingPost is null)
            return null;

        existingPost.Title = blogPost.Title;
        existingPost.Content = blogPost.Content;
        existingPost.UpdatedAt = blogPost.UpdatedAt;

        await _context.SaveChangesAsync();

        return existingPost;
    }

    public async Task<bool> DeleteAsync(Guid id, string userId)
    {
        var post = await _context.BlogPosts
            .FirstOrDefaultAsync(post =>
                post.Id == id && post.UserId == userId);

        if (post is null)
            return false;

        _context.BlogPosts.Remove(post);

        await _context.SaveChangesAsync();

        return true;
    }
}
