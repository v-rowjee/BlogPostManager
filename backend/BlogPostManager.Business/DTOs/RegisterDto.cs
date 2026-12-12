
using System.ComponentModel.DataAnnotations;
using BlogPostManager.Business.Validators;

namespace BlogPostManager.Business.DTOs;

public class RegisterDto
{
    [Required]
    [NotWhitespace]
    [StringLength(100, MinimumLength = 2)]
    public string FirstName { get; set; } = string.Empty;

    [Required]
    [NotWhitespace]
    [StringLength(100, MinimumLength = 2)]
    public string LastName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [StringLength(100, MinimumLength = 8)]
    public string Password { get; set; } = string.Empty;
}
