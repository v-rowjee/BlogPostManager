using System.ComponentModel.DataAnnotations;
using BlogPostManager.Business.Validators;

namespace BlogPostManager.Business.DTOs;

public class ReaderAssistantQuestionDto
{
    [Required]
    public Guid PostId { get; set; }

    [Required]
    [NotWhitespace]
    [StringLength(1000, MinimumLength = 1)]
    public string Question { get; set; } = string.Empty;
}
