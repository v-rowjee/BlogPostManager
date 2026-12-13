using System.ComponentModel.DataAnnotations;
using BlogPostManager.Business.Validators;

namespace BlogPostManager.Business.DTOs;

public class AIChangeToneRequestDto
{
    [Required]
    [NotWhitespace]
    [StringLength(10000, MinimumLength = 1)]
    public string Content { get; set; } = string.Empty;

    [Required]
    [RegularExpression(
        "^(professional|casual|engaging|academic)$",
        ErrorMessage = "Tone must be professional, casual, engaging, or academic.")]
    public string Tone { get; set; } = string.Empty;
}
