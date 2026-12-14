using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using Moq;

namespace BlogPostManager.Tests.Services;

public class ReaderAssistantServiceTests
{
    private readonly Mock<IBlogPostRepository> _posts = new();
    private readonly Mock<IAIService> _ai = new();
    private readonly BlogPost _post = new()
    {
        Id = Guid.NewGuid(),
        Title = "A story",
        Content = string.Join("\n\n", new[] { 'a', 'b', 'c' }
            .Select(letter => new string(letter, 1500)))
    };
    private IReadOnlyList<ReaderAssistantSourceDto> _promptSources = [];

    public ReaderAssistantServiceTests()
    {
        _posts.Setup(posts => posts.GetByIdAsync(_post.Id)).ReturnsAsync(_post);
    }

    [Fact]
    public async Task AskAsync_WhenPostDoesNotExist_ReturnsNull()
    {
        var result = await CreateService().AskAsync(
            new ReaderAssistantQuestionDto { PostId = Guid.NewGuid(), Question = "Why?" },
            CancellationToken.None);

        Assert.Null(result);
        _ai.VerifyNoOtherCalls();
    }

    [Fact]
    public async Task AskAsync_SendsWholeStoryAndReturnsOnlyCitedSources()
    {
        var result = await AskAsync("Because of this [2].");

        Assert.Equal(
            _post.Content,
            string.Join("\n\n", _promptSources.Select(source => source.Excerpt)));
        var source = Assert.Single(result.Sources);
        Assert.Equal(2, source.Number);
        Assert.Equal(320, source.Excerpt.Length);
    }

    [Theory]
    [InlineData("Both [1, 3].", "Both [1, 3].")]
    [InlineData("Both 【1】【3†source】.", "Both [1][3].")]
    [InlineData("Both [1][3] and unknown [9].", "Both [1][3] and unknown [9].")]
    public async Task AskAsync_RecognisesCitationFormats(string text, string expected)
    {
        var result = await AskAsync(text);

        Assert.Equal(expected, result.Answer);
        Assert.Equal([1, 3], result.Sources.Select(source => source.Number));
    }

    [Fact]
    public async Task AskAsync_WhenNothingIsCited_ReturnsNoSources()
    {
        Assert.Empty((await AskAsync("The story does not say.")).Sources);
    }

    private async Task<ReaderAssistantResponseDto> AskAsync(string answer)
    {
        _ai.Setup(ai => ai.AnswerFromSourcesAsync(
                "Why?",
                It.IsAny<IReadOnlyList<ReaderAssistantSourceDto>>(),
                It.IsAny<CancellationToken>()))
            .Callback<string, IReadOnlyList<ReaderAssistantSourceDto>, CancellationToken>(
                (_, sources, _) => _promptSources = sources)
            .ReturnsAsync(new AITextResponseDto { Text = answer });

        var result = await CreateService().AskAsync(
            new ReaderAssistantQuestionDto { PostId = _post.Id, Question = " Why? " },
            CancellationToken.None);
        return Assert.IsType<ReaderAssistantResponseDto>(result);
    }

    private ReaderAssistantService CreateService() => new(_posts.Object, _ai.Object);
}
