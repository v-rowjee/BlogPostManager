namespace BlogPostManager.Business.DTOs;

public class ReaderAssistantResponseDto
{
    public string Answer { get; set; } = string.Empty;

    public IReadOnlyList<ReaderAssistantSourceDto> Sources { get; set; } = [];
}
