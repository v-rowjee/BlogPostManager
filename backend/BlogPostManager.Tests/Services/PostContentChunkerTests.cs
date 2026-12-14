using BlogPostManager.Business.Services;

namespace BlogPostManager.Tests.Services;

public class PostContentChunkerTests
{
    [Theory]
    [InlineData("")]
    [InlineData(" \n\n ")]
    public void Chunk_WhenContentIsBlank_ReturnsNoChunks(string content)
    {
        Assert.Empty(PostContentChunker.Chunk(content));
    }

    [Fact]
    public void Chunk_CombinesShortParagraphs()
    {
        Assert.Equal(
            ["First.\n\nSecond."],
            PostContentChunker.Chunk("First.\r\n\r\nSecond."));
    }

    [Fact]
    public void Chunk_SplitsLongParagraphsWithinTheLimitWithoutLosingWords()
    {
        var words = Enumerable.Range(0, 1000).Select(index => $"word{index}").ToArray();

        var chunks = PostContentChunker.Chunk(string.Join(' ', words));

        Assert.All(chunks, chunk =>
            Assert.InRange(chunk.Length, 1, PostContentChunker.MaximumChunkLength));
        var retained = chunks.SelectMany(chunk => chunk.Split(' ')).ToHashSet();
        Assert.All(words, word => Assert.Contains(word, retained));
    }

    [Fact]
    public void Chunk_WhenTextHasALongUnbrokenRun_DoesNotProduceExcessiveChunks()
    {
        var chunks = PostContentChunker.Chunk("Link: " + new string('a', 5000));

        Assert.InRange(chunks.Count, 3, 4);
    }
}
