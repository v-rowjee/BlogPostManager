using System.Globalization;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.DataAccess.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.DataAccess.Repositories;

public class PostEmbeddingRepository : IPostEmbeddingRepository
{
    private readonly AppDbContext _context;

    public PostEmbeddingRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<PostToEmbed>> GetPendingAsync(
        string model,
        int take,
        CancellationToken cancellationToken)
    {
        // Editing a post deletes its embedding, so a missing one covers new and edited posts.
        return await _context.Database.SqlQuery<PostToEmbed>(
            $"""
            SELECT p."Id", p."Title", p."Content"
            FROM "BlogPosts" p
            WHERE NOT EXISTS (
                SELECT 1 FROM "BlogPostEmbeddings" e
                WHERE e."PostId" = p."Id" AND e."Model" = {model})
            ORDER BY p."CreatedAt" DESC
            LIMIT {take}
            """)
            .ToListAsync(cancellationToken);
    }

    public async Task SaveAsync(
        PostToEmbed post,
        string model,
        float[] embedding,
        CancellationToken cancellationToken)
    {
        var vector = $"[{string.Join(',', embedding.Select(value =>
            value.ToString("R", CultureInfo.InvariantCulture)))}]";

        // The lock makes this wait for an edit in progress, then compare the new text.
        await _context.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO "BlogPostEmbeddings" ("PostId", "Model", "Embedding")
            SELECT p."Id", {model}, {vector}::vector
            FROM "BlogPosts" p
            WHERE p."Id" = {post.Id}
                AND p."Title" = {post.Title}
                AND p."Content" = {post.Content}
            FOR SHARE
            ON CONFLICT ("PostId") DO UPDATE
            SET "Model" = excluded."Model", "Embedding" = excluded."Embedding"
            """,
            cancellationToken);
    }
}
