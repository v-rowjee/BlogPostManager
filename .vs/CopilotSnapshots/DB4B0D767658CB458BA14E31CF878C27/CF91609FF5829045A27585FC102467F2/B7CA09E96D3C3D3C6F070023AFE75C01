
using System.ComponentModel.DataAnnotations;
using BlogPostManager.Business.Validators;

namespace BlogPostManager.Business.DTOs;

public class CreateBlogPostDto
{
    [Required]
    [NotWhitespace]
    [StringLength(200, MinimumLength = 3)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [NotWhitespace]
    [StringLength(10000, MinimumLength = 10)]
    public string Content { get; set; } = string.Empty;

    [Required]
    [NotWhitespace]
    [StringLength(100, MinimumLength = 2)]
    public string Author { get; set; } = string.Empty;
}
