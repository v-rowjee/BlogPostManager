
using BlogPostManager.Business.Entities;

namespace BlogPostManager.Business.Interfaces;

public interface IBlogPostRepository
{
    Task<IReadOnlyList<BlogPost>> GetAllAsync();

    Task<(IReadOnlyList<BlogPost> Posts, int TotalCount)> GetPageAsync(
        int skip,
        int take,
        string? searchTerm,
        bool oldestFirst);

    Task<BlogPost?> GetByIdAsync(Guid id);

    /// <summary>Gets the posts most like the given one, closest first.</summary>
    Task<IReadOnlyList<BlogPost>> GetRelatedAsync(Guid id, int take);

    Task<BlogPost?> GetByIdForUserAsync(Guid id, string userId);

    Task<BlogPost> CreateAsync(BlogPost blogPost);

    Task<BlogPost?> UpdateAsync(BlogPost blogPost, string userId);

    Task<bool> DeleteAsync(Guid id, string userId);
}
