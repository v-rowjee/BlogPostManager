
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Enums;

namespace BlogPostManager.Business.Interfaces;

public interface IBlogPostRepository
{
    Task<IReadOnlyList<BlogPost>> GetAllAsync();

    Task<(IReadOnlyList<BlogPost> Posts, int TotalCount)> GetPageAsync(
        int skip,
        int take,
        string? searchTerm,
        BlogPostSort sort);

    Task<BlogPost?> GetByIdAsync(Guid id);

    Task<BlogPost?> GetByIdForUserAsync(Guid id, string userId);

    Task<BlogPost> CreateAsync(BlogPost blogPost);

    Task<BlogPost?> UpdateAsync(BlogPost blogPost, string userId);

    Task<bool> DeleteAsync(Guid id, string userId);
}
