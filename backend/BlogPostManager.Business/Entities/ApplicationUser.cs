
using Microsoft.AspNetCore.Identity;

namespace BlogPostManager.Business.Entities;

public class ApplicationUser : IdentityUser
{
    public string FirstName { get; set; } = string.Empty;

    public string LastName { get; set; } = string.Empty;
    public ICollection<BlogPost> BlogPosts { get; set; } = new List<BlogPost>();
}
