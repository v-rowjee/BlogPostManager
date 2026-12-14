using System.Text.RegularExpressions;

namespace BlogPostManager.Business.Services;

/// <summary>Splits a story into single lines or sentences that can be cited.</summary>
public static partial class PostContentChunker
{
    public static IReadOnlyList<string> Chunk(string content) =>
        (content ?? string.Empty)
            .Split('\n')
            .SelectMany(line => SentenceBoundary().Split(line.Trim()))
            // Skip blank lines and Markdown-only lines such as "---".
            .Where(text => text.Any(char.IsLetterOrDigit))
            .ToArray();

    // Whitespace after closing punctuation and before a capital letter. A digit
    // before the punctuation is excluded so "1. Item" stays in one piece.
    [GeneratedRegex(@"(?<=[^\d\s][.!?][""'”’)*_]*)\s+(?=[""'“‘(\[*_]*\p{Lu})")]
    private static partial Regex SentenceBoundary();
}
