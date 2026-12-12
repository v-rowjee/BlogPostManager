
using System.ComponentModel.DataAnnotations;

namespace BlogPostManager.Business.Validators;

public class NotWhitespaceAttribute : ValidationAttribute
{
    public NotWhitespaceAttribute()
        : base("The {0} field cannot be empty or contain only whitespace.")
    {
    }

    public override bool IsValid(object? value)
    {
        if (value is not string text)
            return false;

        return !string.IsNullOrWhiteSpace(text);
    }
}
