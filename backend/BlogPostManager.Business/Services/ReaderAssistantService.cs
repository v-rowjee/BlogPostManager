using System.Text.RegularExpressions;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;

namespace BlogPostManager.Business.Services;

public sealed partial class ReaderAssistantService : IReaderAssistantService
{
    private const int MaximumExcerptLength = 120;

    private readonly IBlogPostRepository _blogPostRepository;
    private readonly IAIService _aiService;

    public ReaderAssistantService(
        IBlogPostRepository blogPostRepository,
        IAIService aiService)
    {
        _blogPostRepository = blogPostRepository;
        _aiService = aiService;
    }

    public async Task<ReaderAssistantResponseDto?> AskAsync(
        ReaderAssistantQuestionDto request,
        CancellationToken cancellationToken)
    {
        var post = await _blogPostRepository.GetByIdAsync(request.PostId);
        if (post is null)
            return null;

        // Stories are short enough to send in full, split into citable lines.
        var sources = PostContentChunker.Chunk(post.Content)
            .Select((text, index) => new ReaderAssistantSourceDto
            {
                Number = index + 1,
                Title = post.Title,
                Excerpt = text,
                ChunkIndex = index
            })
            .ToArray();

        var response = await _aiService.AnswerFromSourcesAsync(
            request.Question.Trim(),
            sources,
            cancellationToken);

        // Some models cite as 【1】 or 【1†source】 rather than [1].
        var answer = AlternateCitation().Replace(response.Text, "[$1]");
        var citedNumbers = Citation().Matches(answer)
            .SelectMany(match => match.Groups[1].Value.Split(','))
            .Select(number => number.Trim())
            .ToHashSet();

        return new ReaderAssistantResponseDto
        {
            Answer = answer,
            Sources = sources
                .Where(source => citedNumbers.Contains(source.Number.ToString()))
                .Select(source => new ReaderAssistantSourceDto
                {
                    Number = source.Number,
                    Title = source.Title,
                    Excerpt = Truncate(source.Excerpt),
                    ChunkIndex = source.ChunkIndex
                })
                .ToArray()
        };
    }

    private static string Truncate(string text) =>
        text.Length <= MaximumExcerptLength
            ? text
            : $"{text[..(MaximumExcerptLength - 3)].TrimEnd()}...";

    [GeneratedRegex(@"【(\d+)[^】]*】")]
    private static partial Regex AlternateCitation();

    [GeneratedRegex(@"\[(\d+(?:\s*,\s*\d+)*)\]")]
    private static partial Regex Citation();
}
