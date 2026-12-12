
using BlogPostManager.Business.Entities;

namespace BlogPostManager.Business.Interfaces;

public interface IBlogPostRepository
{
    Task<IReadOnlyList<BlogPost>> GetAllAsync();

    Task<BlogPost?> GetByIdAsync(Guid id);

    Task<BlogPost> CreateAsync(BlogPost blogPost);

    Task<BlogPost?> UpdateAsync(BlogPost blogPost);

    Task<bool> DeleteAsync(Guid id);
}
