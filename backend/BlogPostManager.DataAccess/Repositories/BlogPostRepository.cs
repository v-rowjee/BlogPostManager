
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Enums;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.DataAccess.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.DataAccess.Repositories;

public class BlogPostRepository : IBlogPostRepository
{
    // A search must be more alike its closest words than this, from 0 to 1, to count as a typo.
    // Lower values match different words: "react" scores exactly 0.5 against "Reading".
    private const double TypoSimilarityThreshold = 0.5;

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
        BlogPostSort sort)
    {
        IQueryable<BlogPost> query = _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking();

        var search = searchTerm?.Trim();
        if (string.IsNullOrEmpty(search))
        {
            return (
                await OrderByDate(query, sort).Skip(skip).Take(take).ToListAsync(),
                await query.CountAsync());
        }

        var matches = FindFullTextMatches(search);
        var totalCount = await matches.CountAsync();
        if (totalCount == 0)
        {
            matches = FindSimilarMatches(search);
            totalCount = await matches.CountAsync();
        }

        var results = query.Join(
            matches,
            post => post.Id,
            match => match.PostId,
            (post, match) => new { Post = post, match.Rank });
        var orderedPosts = sort == BlogPostSort.Relevance
            ? results
                .OrderByDescending(result => result.Rank)
                .ThenByDescending(result => result.Post.CreatedAt)
                .ThenByDescending(result => result.Post.Id)
                .Select(result => result.Post)
            : OrderByDate(results.Select(result => result.Post), sort);

        return (
            await orderedPosts.Skip(skip).Take(take).ToListAsync(),
            totalCount);
    }

    private static IQueryable<BlogPost> OrderByDate(
        IQueryable<BlogPost> posts,
        BlogPostSort sort)
    {
        return sort == BlogPostSort.Oldest
            ? posts.OrderBy(post => post.CreatedAt).ThenBy(post => post.Id)
            : posts.OrderByDescending(post => post.CreatedAt)
                .ThenByDescending(post => post.Id);
    }

    /// <summary>
    /// Finds posts containing every search word, ranked by the weights stored in
    /// SearchVector: title, then author, then content. The last word also matches as a
    /// prefix (":*"), because the reader may still be typing it. The 'simple' query finds
    /// author names that 'english' ignores as stop words, which leave its query null.
    /// </summary>
    private IQueryable<SearchMatch> FindFullTextMatches(string search)
    {
        return _context.Database.SqlQuery<SearchMatch>(
            $"""
            SELECT p."Id" AS "PostId", ts_rank(p."SearchVector", search.query)::float8 AS "Rank"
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
    /// Finds posts whose title or author resembles the search, to tolerate typos. Content
    /// is left out, as comparing whole stories is slow and matches too loosely.
    /// </summary>
    private IQueryable<SearchMatch> FindSimilarMatches(string search)
    {
        return _context.Database.SqlQuery<SearchMatch>(
            $"""
            SELECT candidate."PostId", candidate."Rank"
            FROM (
                SELECT
                    p."Id" AS "PostId",
                    greatest(
                        word_similarity({search}, p."Title"),
                        word_similarity({search}, u."FirstName"))::float8 AS "Rank"
                FROM "BlogPosts" p
                LEFT JOIN "AspNetUsers" u ON u."Id" = p."UserId"
            ) candidate
            WHERE candidate."Rank" > {TypoSimilarityThreshold}
            """);
    }

    private sealed record SearchMatch(Guid PostId, double Rank);

    public async Task<BlogPost?> GetByIdAsync(Guid id)
    {
        return await _context.BlogPosts
            .Include(post => post.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(post => post.Id == id);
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
