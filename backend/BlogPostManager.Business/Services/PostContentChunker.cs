namespace BlogPostManager.Business.Services;

public static class PostContentChunker
{
    public const int MaximumChunkLength = 1800;
    private const int OverlapLength = 200;

    public static IReadOnlyList<string> Chunk(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            return [];

        var chunks = new List<string>();
        var current = string.Empty;

        foreach (var paragraph in content
                     .Split(["\r\n\r\n", "\n\n"], StringSplitOptions.RemoveEmptyEntries)
                     .Select(part => part.Trim())
                     .Where(part => part.Length > 0))
        {
            if (paragraph.Length > MaximumChunkLength)
            {
                if (current.Length > 0)
                {
                    chunks.Add(current);
                    current = string.Empty;
                }

                AddLongParagraphChunks(chunks, paragraph);
                continue;
            }

            var combinedLength = current.Length == 0
                ? paragraph.Length
                : current.Length + 2 + paragraph.Length;

            if (combinedLength > MaximumChunkLength)
            {
                chunks.Add(current);
                current = paragraph;
            }
            else
            {
                current = current.Length == 0
                    ? paragraph
                    : $"{current}\n\n{paragraph}";
            }
        }

        if (current.Length > 0)
            chunks.Add(current);

        return chunks;
    }

    private static void AddLongParagraphChunks(
        ICollection<string> chunks,
        string paragraph)
    {
        var start = 0;
        while (start < paragraph.Length)
        {
            var end = Math.Min(start + MaximumChunkLength, paragraph.Length);
            if (end < paragraph.Length)
            {
                // Only accept a boundary past the overlap, so every chunk makes
                // real progress even when the text has very long unbroken runs.
                var boundary = paragraph.LastIndexOf(' ', end - 1, end - start);
                if (boundary > start + MaximumChunkLength / 2)
                    end = boundary;
            }

            chunks.Add(paragraph[start..end].Trim());
            if (end >= paragraph.Length)
                break;

            start = end - OverlapLength;
        }
    }
}
