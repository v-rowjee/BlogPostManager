using System.ComponentModel.DataAnnotations;
using BlogPostManager.Business.Validators;

namespace BlogPostManager.Business.DTOs;

public class AIContentRequestDto
{
    [Required]
    [NotWhitespace]
    [StringLength(10000, MinimumLength = 1)]
    public string Content { get; set; } = string.Empty;
}
