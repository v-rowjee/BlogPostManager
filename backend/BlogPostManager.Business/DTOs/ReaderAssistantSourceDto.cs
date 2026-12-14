namespace BlogPostManager.Business.DTOs;

public class ReaderAssistantSourceDto
{
    public int Number { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Excerpt { get; set; } = string.Empty;

    public int ChunkIndex { get; set; }
}
