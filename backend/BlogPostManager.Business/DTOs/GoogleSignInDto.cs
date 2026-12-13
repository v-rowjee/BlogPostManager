using System.ComponentModel.DataAnnotations;

namespace BlogPostManager.Business.DTOs;

public class GoogleSignInDto
{
    [Required]
    public string Credential { get; set; } = string.Empty;
}
