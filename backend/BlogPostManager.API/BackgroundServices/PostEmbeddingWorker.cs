using BlogPostManager.Business.Interfaces;

namespace BlogPostManager.API.BackgroundServices;

/// <summary>
/// Regularly embeds new and edited posts. Related posts use word matching until then.
/// </summary>
public sealed class PostEmbeddingWorker : BackgroundService
{
    private static readonly TimeSpan CheckInterval = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan RetryInterval = TimeSpan.FromMinutes(10);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<PostEmbeddingWorker> _logger;

    public PostEmbeddingWorker(
        IServiceScopeFactory scopeFactory,
        ILogger<PostEmbeddingWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            var succeeded = false;
            try
            {
                using var scope = _scopeFactory.CreateScope();
                if (!scope.ServiceProvider.GetRequiredService<IEmbeddingClient>().IsConfigured)
                {
                    _logger.LogInformation(
                        "Gemini is not configured, so related posts will use word matching.");
                    return;
                }

                succeeded = await scope.ServiceProvider
                    .GetRequiredService<IPostEmbeddingService>()
                    .EmbedPendingPostsAsync(stoppingToken);
            }
            catch (Exception exception) when (!stoppingToken.IsCancellationRequested)
            {
                // An unhandled exception here would stop the whole API.
                _logger.LogError(exception, "Embedding blog posts failed.");
            }

            await Task.Delay(succeeded ? CheckInterval : RetryInterval, stoppingToken);
        }
    }
}
