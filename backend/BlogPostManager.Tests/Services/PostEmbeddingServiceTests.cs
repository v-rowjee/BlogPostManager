using System.Net;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace BlogPostManager.Tests.Services;

public class PostEmbeddingServiceTests
{
    private static readonly PostToEmbed First = new(Guid.NewGuid(), "First", "One");
    private static readonly PostToEmbed Second = new(Guid.NewGuid(), "Second", "Two");
    private static readonly float[] Embedding = [1f];

    private readonly Mock<IPostEmbeddingRepository> _repository = new();
    private readonly Mock<IEmbeddingClient> _client = new();
    private readonly PostEmbeddingService _service;

    public PostEmbeddingServiceTests()
    {
        _client.Setup(client => client.Model).Returns("test-model");
        _client
            .Setup(client => client.EmbedAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(Embedding);
        _repository
            .Setup(repo => repo.GetPendingAsync(
                "test-model", It.IsAny<int>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([First, Second]);
        _service = new PostEmbeddingService(
            _repository.Object,
            _client.Object,
            NullLogger<PostEmbeddingService>.Instance);
    }

    [Fact]
    public async Task EmbedPendingPostsAsync_SavesAnEmbeddingOfEachTitleAndContent()
    {
        Assert.True(await _service.EmbedPendingPostsAsync(CancellationToken.None));

        _client.Verify(client => client.EmbedAsync("First\n\nOne", It.IsAny<CancellationToken>()));
        VerifySaved(First, Times.Once());
        VerifySaved(Second, Times.Once());
    }

    [Fact]
    public async Task EmbedPendingPostsAsync_SkipsARejectedPostButReportsFailure()
    {
        FailFirstPost(HttpStatusCode.BadRequest);

        Assert.False(await _service.EmbedPendingPostsAsync(CancellationToken.None));

        VerifySaved(First, Times.Never());
        VerifySaved(Second, Times.Once());
    }

    [Fact]
    public async Task EmbedPendingPostsAsync_StopsWhenRateLimited()
    {
        FailFirstPost(HttpStatusCode.TooManyRequests);

        Assert.False(await _service.EmbedPendingPostsAsync(CancellationToken.None));

        VerifySaved(Second, Times.Never());
    }

    private void FailFirstPost(HttpStatusCode status) =>
        _client
            .Setup(client => client.EmbedAsync("First\n\nOne", It.IsAny<CancellationToken>()))
            .ThrowsAsync(new HttpRequestException(null, null, status));

    private void VerifySaved(PostToEmbed post, Times times) =>
        _repository.Verify(
            repo => repo.SaveAsync(
                post, "test-model", Embedding, It.IsAny<CancellationToken>()),
            times);
}
