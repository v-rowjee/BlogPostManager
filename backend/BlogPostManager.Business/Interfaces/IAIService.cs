using BlogPostManager.Business.DTOs;

namespace BlogPostManager.Business.Interfaces;

public interface IAIService
{
    Task<AITextResponseDto> ImproveAsync(
        AIContentRequestDto request,
        CancellationToken cancellationToken);

    Task<AITextResponseDto> ContinueAsync(
        AIContentRequestDto request,
        CancellationToken cancellationToken);

    Task<AITextResponseDto> SummariseAsync(
        AIContentRequestDto request,
        CancellationToken cancellationToken);

    Task<AITitlesResponseDto> SuggestTitlesAsync(
        AIContentRequestDto request,
        CancellationToken cancellationToken);

    Task<AITextResponseDto> ChangeToneAsync(
        AIChangeToneRequestDto request,
        CancellationToken cancellationToken);

    Task<AITextResponseDto> AnswerFromSourcesAsync(
        string question,
        IReadOnlyList<ReaderAssistantSourceDto> sources,
        CancellationToken cancellationToken);
}
