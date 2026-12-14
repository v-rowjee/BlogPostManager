using System.Net;
using BlogPostManager.Business.Interfaces;
using Microsoft.Extensions.Logging;

namespace BlogPostManager.Business.Services;

public sealed class PostEmbeddingService : IPostEmbeddingService
{
    private const int BatchSize = 20;

    private readonly IPostEmbeddingRepository _repository;
    private readonly IEmbeddingClient _embeddingClient;
    private readonly ILogger<PostEmbeddingService> _logger;

    public PostEmbeddingService(
        IPostEmbeddingRepository repository,
        IEmbeddingClient embeddingClient,
        ILogger<PostEmbeddingService> logger)
    {
        _repository = repository;
        _embeddingClient = embeddingClient;
        _logger = logger;
    }

    public async Task<bool> EmbedPendingPostsAsync(CancellationToken cancellationToken)
    {
        while (true)
        {
            var posts = await _repository.GetPendingAsync(
                _embeddingClient.Model,
                BatchSize,
                cancellationToken);
            var succeeded = true;

            foreach (var post in posts)
            {
                try
                {
                    var embedding = await _embeddingClient.EmbedAsync(
                        $"{post.Title}\n\n{post.Content}",
                        cancellationToken);
                    await _repository.SaveAsync(
                        post,
                        _embeddingClient.Model,
                        embedding,
                        cancellationToken);
                }
                catch (HttpRequestException exception)
                {
                    succeeded = false;
                    _logger.LogWarning(
                        "Could not embed blog post {PostId}. Gemini returned status {StatusCode}.",
                        post.Id,
                        (int?)exception.StatusCode);

                    // Only a rejected post is worth skipping. An outage or rate limit
                    // would fail the remaining posts too.
                    if (exception.StatusCode != HttpStatusCode.BadRequest)
                        return false;
                }
            }

            if (posts.Count > 0 && succeeded)
                _logger.LogInformation("Embedded {PostCount} blog posts.", posts.Count);

            if (!succeeded || posts.Count < BatchSize)
                return succeeded;
        }
    }
}
