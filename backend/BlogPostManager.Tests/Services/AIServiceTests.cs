using System.Net;
using System.Text;
using System.Text.Json;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace BlogPostManager.Tests.Services;

public class AIServiceTests
{
    [Fact]
    public async Task ImproveAsync_SendsAuthenticatedOpenAICompatibleRequest()
    {
        var handler = new StubHttpMessageHandler(_ =>
            JsonResponse(HttpStatusCode.OK, """
                {"choices":[{"message":{"content":"An improved paragraph."}}]}
                """));
        var service = CreateService(handler);

        var result = await service.ImproveAsync(
            new AIContentRequestDto { Content = "A paragraph to improve." },
            CancellationToken.None);

        Assert.Equal("An improved paragraph.", result.Text);
        Assert.Equal(HttpMethod.Post, handler.Request!.Method);
        Assert.Equal(
            "https://api.groq.com/openai/v1/chat/completions",
            handler.Request.RequestUri!.ToString());
        Assert.Equal(
            "Bearer",
            handler.Request.Headers.Authorization!.Scheme);
        Assert.Equal("test-key", handler.Request.Headers.Authorization.Parameter);

        using var requestBody = JsonDocument.Parse(handler.Body!);
        Assert.Equal(
            "test-model",
            requestBody.RootElement.GetProperty("model").GetString());
        Assert.Equal(
            "A paragraph to improve.",
            requestBody.RootElement.GetProperty("messages")[1]
                .GetProperty("content").GetString());
    }

    [Fact]
    public async Task SuggestTitlesAsync_ParsesAndDeduplicatesTitleLines()
    {
        var handler = new StubHttpMessageHandler(_ =>
            JsonResponse(HttpStatusCode.OK, """
                {"choices":[{"message":{"content":"1. First title\n2. Second title\n3. First title\n4. Fourth title"}}]}
                """));
        var service = CreateService(handler);

        var result = await service.SuggestTitlesAsync(
            new AIContentRequestDto { Content = "A blog post." },
            CancellationToken.None);

        Assert.Equal(
            ["First title", "Second title", "Fourth title"],
            result.Titles);
    }

    [Fact]
    public async Task ImproveAsync_WhenProviderFails_ReturnsSafeProviderError()
    {
        var handler = new StubHttpMessageHandler(_ =>
            JsonResponse(HttpStatusCode.Unauthorized, """{"error":"private provider detail"}"""));
        var service = CreateService(handler);

        var exception = await Assert.ThrowsAsync<AIServiceException>(() =>
            service.ImproveAsync(
                new AIContentRequestDto { Content = "A paragraph to improve." },
                CancellationToken.None));

        Assert.Equal((int)HttpStatusCode.BadGateway, exception.StatusCode);
        Assert.DoesNotContain("private provider detail", exception.Message);
    }

    [Fact]
    public async Task ImproveAsync_WhenResponseIsInvalid_ReturnsSafeProviderError()
    {
        var handler = new StubHttpMessageHandler(_ =>
            JsonResponse(HttpStatusCode.OK, """{"choices":[]}"""));
        var service = CreateService(handler);

        var exception = await Assert.ThrowsAsync<AIServiceException>(() =>
            service.ImproveAsync(
                new AIContentRequestDto { Content = "A paragraph to improve." },
                CancellationToken.None));

        Assert.Equal((int)HttpStatusCode.BadGateway, exception.StatusCode);
    }

    private static AIService CreateService(StubHttpMessageHandler handler)
    {
        var client = new HttpClient(handler)
        {
            BaseAddress = new Uri("https://api.groq.com/openai/v1/")
        };

        return new AIService(
            client,
            Options.Create(new GroqOptions
            {
                ApiKey = "test-key",
                Model = "test-model"
            }),
            NullLogger<AIService>.Instance);
    }

    private static HttpResponseMessage JsonResponse(
        HttpStatusCode statusCode,
        string body) =>
        new(statusCode)
        {
            Content = new StringContent(body, Encoding.UTF8, "application/json")
        };

    private sealed class StubHttpMessageHandler(
        Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public HttpRequestMessage? Request { get; private set; }
        public string? Body { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            Request = request;
            Body = request.Content is null
                ? null
                : await request.Content.ReadAsStringAsync(cancellationToken);
            return respond(request);
        }
    }
}
