using BlogPostManager.Business.DTOs;

namespace BlogPostManager.Business.Interfaces;

public interface IReaderAssistantService
{
    Task<ReaderAssistantResponseDto?> AskAsync(
        ReaderAssistantQuestionDto request,
        CancellationToken cancellationToken);
}
