using System.Net;
using System.Text;
using System.Text.Json;
using BlogPostManager.Business.Services;
using Microsoft.Extensions.Options;

namespace BlogPostManager.Tests.Services;

public class GeminiEmbeddingClientTests
{
    [Fact]
    public async Task EmbedAsync_SendsAuthenticatedRequestAndReadsVector()
    {
        var handler = new StubHandler(HttpStatusCode.OK, Body(GeminiEmbeddingClient.Dimensions));

        var embedding = await CreateClient(handler).EmbedAsync("A story.", CancellationToken.None);

        Assert.Equal(GeminiEmbeddingClient.Dimensions, embedding.Length);
        Assert.Equal(0.5f, embedding[0]);
        Assert.Equal(
            "https://gemini.test/v1beta/models/test-model:embedContent",
            handler.Request!.RequestUri!.ToString());
        Assert.Equal("test-key", handler.Request.Headers.GetValues("x-goog-api-key").Single());

        using var body = JsonDocument.Parse(handler.Body!);
        Assert.Equal(
            GeminiEmbeddingClient.Dimensions,
            body.RootElement.GetProperty("output_dimensionality").GetInt32());
        Assert.EndsWith(
            "A story.",
            body.RootElement.GetProperty("content").GetProperty("parts")[0]
                .GetProperty("text").GetString());
    }

    [Fact]
    public async Task EmbedAsync_RejectsVectorOfWrongSize()
    {
        var client = CreateClient(new StubHandler(HttpStatusCode.OK, Body(3)));

        await Assert.ThrowsAsync<JsonException>(
            () => client.EmbedAsync("A story.", CancellationToken.None));
    }

    [Fact]
    public async Task EmbedAsync_WhenProviderFails_ReportsStatus()
    {
        var client = CreateClient(new StubHandler(HttpStatusCode.TooManyRequests, "{}"));

        var exception = await Assert.ThrowsAsync<HttpRequestException>(
            () => client.EmbedAsync("A story.", CancellationToken.None));
        Assert.Equal(HttpStatusCode.TooManyRequests, exception.StatusCode);
    }

    [Theory]
    [InlineData("", false)]
    [InlineData("test-key", true)]
    public void IsConfigured_RequiresApiKey(string apiKey, bool expected)
    {
        var client = CreateClient(new StubHandler(HttpStatusCode.OK, "{}"), apiKey);

        Assert.Equal(expected, client.IsConfigured);
    }

    private static string Body(int size) => JsonSerializer.Serialize(
        new { embedding = new { values = Enumerable.Repeat(0.5f, size) } });

    private static GeminiEmbeddingClient CreateClient(
        HttpMessageHandler handler,
        string apiKey = "test-key") =>
        new(
            new HttpClient(handler) { BaseAddress = new Uri("https://gemini.test/v1beta/") },
            Options.Create(new GeminiOptions { ApiKey = apiKey, EmbeddingModel = "test-model" }));

    private sealed class StubHandler(HttpStatusCode status, string responseBody)
        : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }

        public string? Body { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            Request = request;
            Body = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(status)
            {
                Content = new StringContent(responseBody, Encoding.UTF8, "application/json")
            };
        }
    }
}
