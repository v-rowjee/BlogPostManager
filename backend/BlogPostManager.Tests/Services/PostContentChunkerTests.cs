using BlogPostManager.Business.Services;

namespace BlogPostManager.Tests.Services;

public class PostContentChunkerTests
{
    [Theory]
    [InlineData("")]
    [InlineData(" \n\n ")]
    [InlineData("---")]
    public void Chunk_WhenContentHasNoText_ReturnsNoChunks(string content)
    {
        Assert.Empty(PostContentChunker.Chunk(content));
    }

    [Fact]
    public void Chunk_SplitsLinesAndSentences()
    {
        Assert.Equal(
            ["## Stack", "**It is fast.**", "Is it safe?", "Yes.", "1. React", "- .NET 10"],
            PostContentChunker.Chunk(
                "## Stack\r\n\r\n**It is fast.** Is it safe? Yes.\n\n1. React\n- .NET 10"));
    }

    [Fact]
    public void Chunk_DoesNotSplitInsideNumbersOrNames()
    {
        const string text = "Version 3.5 of Node.js runs on example.com today.";

        Assert.Equal([text], PostContentChunker.Chunk(text));
    }
}
