using System.Net.Http.Json;
using System.Text.Json;
using BlogPostManager.Business.Interfaces;
using Microsoft.Extensions.Options;

namespace BlogPostManager.Business.Services;

public sealed class GeminiOptions
{
    public string BaseUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string EmbeddingModel { get; set; } = string.Empty;
}

public sealed class GeminiEmbeddingClient : IEmbeddingClient
{
    // Must match the size of the Embedding column in the BlogPostEmbeddings table.
    public const int Dimensions = 768;

    private readonly HttpClient _httpClient;
    private readonly GeminiOptions _options;

    public GeminiEmbeddingClient(
        HttpClient httpClient,
        IOptions<GeminiOptions> options)
    {
        _httpClient = httpClient;
        _options = options.Value;
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_options.ApiKey) &&
        !string.IsNullOrWhiteSpace(_options.EmbeddingModel);

    public string Model => _options.EmbeddingModel;

    public async Task<float[]> EmbedAsync(
        string text,
        CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Post,
            $"models/{Model}:embedContent");
        request.Headers.Add("x-goog-api-key", _options.ApiKey);
        request.Content = JsonContent.Create(new
        {
            // gemini-embedding-2 takes its task as a prefix rather than a field.
            content = new
            {
                parts = new[] { new { text = $"task: sentence similarity | query: {text}" } }
            },
            output_dimensionality = Dimensions
        });

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadFromJsonAsync<EmbedResponse>(cancellationToken);
        var values = body?.Embedding?.Values;
        if (values?.Length != Dimensions)
        {
            throw new JsonException(
                $"Gemini returned {values?.Length ?? 0} embedding values instead of {Dimensions}.");
        }

        return values;
    }

    private sealed record EmbedResponse(EmbeddingValues? Embedding);

    private sealed record EmbeddingValues(float[]? Values);
}
