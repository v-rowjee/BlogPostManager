
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.DataAccess.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.DataAccess.Repositories;

public class BlogPostRepository : IBlogPostRepository
{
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

        var normalizedSearch = searchTerm?.Trim().ToLowerInvariant();
        if (!string.IsNullOrEmpty(normalizedSearch))
        {
            query = query.Where(post =>
                post.Title.ToLower().Contains(normalizedSearch) ||
                post.Content.ToLower().Contains(normalizedSearch) ||
                (post.User != null &&
                 post.User.FirstName.ToLower().Contains(normalizedSearch)));
        }

        var totalCount = await query.CountAsync();
        var orderedQuery = oldestFirst
            ? query.OrderBy(post => post.CreatedAt).ThenBy(post => post.Id)
            : query.OrderByDescending(post => post.CreatedAt)
                .ThenByDescending(post => post.Id);
        var posts = await orderedQuery
            .Skip(skip)
            .Take(take)
            .ToListAsync();

        return (posts, totalCount);
    }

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
