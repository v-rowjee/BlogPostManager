using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using BlogPostManager.DataAccess.Repositories;

namespace BlogPostManager.Tests.Repositories;

public class RelatedPostsTests : PostgresTestBase
{
    private const string Model = "test-model";

    [PostgresFact]
    public async Task WithoutEmbeddings_ReturnsPostsSharingDistinctiveWords_ClosestFirst()
    {
        var source = await AddPostAsync("Brewing espresso", "Grind coffee beans finely.", "Ved");
        await AddPostAsync("Coffee", "Roasting beans at home.", "James");
        await AddPostAsync("Espresso brewing", "Grind coffee beans and tamp.", "Priya");
        await AddPostAsync("Mountain hiking", "Boots, maps and weather.", "Ved");
        await AddPostAsync("Database indexes", "Queries and tables.", "James");
        // A word is only distinctive if most posts do not use it.
        for (var index = 0; index < 10; index++)
            await AddPostAsync($"Filler {index}", "Unrelated words.", "Ved");

        Assert.Equal(["Espresso brewing", "Coffee"], await GetRelatedAsync(source));
        Assert.Equal(["Espresso brewing"], await GetRelatedAsync(source, take: 1));
    }

    [PostgresFact]
    public async Task WithoutEmbeddings_SharingOnlyAnAuthorIsNotRelated()
    {
        var source = await AddPostAsync("Brewing espresso", "Grind coffee beans.", "Zachary");
        await AddPostAsync("Mountain hiking", "Boots, maps and weather.", "Zachary");
        await AddPostAsync("Database indexes", "Queries and tables.", "James");

        Assert.Empty(await GetRelatedAsync(source));
    }

    [PostgresFact]
    public async Task WithEmbeddings_ReturnsPostsWithSimilarMeaning_ClosestFirst()
    {
        var source = await AddPostAsync("Cars", "Unrelated words.", "Ved");
        var close = await AddPostAsync("Automobiles", "Something else.", "James");
        var closest = await AddPostAsync("Motoring", "Another topic.", "James");
        var distant = await AddPostAsync("Cars again", "Unrelated words.", "Ved");
        await EmbedAsync(source, 1, 0);
        await EmbedAsync(close, 1, 0.5f);
        await EmbedAsync(closest, 1, 0.1f);
        await EmbedAsync(distant, 0, 1);

        Assert.Equal(["Motoring", "Automobiles"], await GetRelatedAsync(source));
    }

    [PostgresFact]
    public async Task WithEmbeddings_IgnoresEmbeddingsFromAnotherModel()
    {
        var source = await AddPostAsync("Cars", "Unrelated words.", "Ved");
        var other = await AddPostAsync("Automobiles", "Something else.", "James");
        await EmbedAsync(source, 1, 0);
        await EmbedAsync(other, 1, 0, model: "older-model");

        Assert.Empty(await GetRelatedAsync(source));
    }

    [PostgresFact]
    public async Task UnknownPost_HasNoRelatedPosts()
    {
        await AddPostAsync("Cars", "Unrelated words.", "Ved");

        Assert.Empty(await Repository.GetRelatedAsync(Guid.NewGuid(), 3));
    }

    [PostgresFact]
    public async Task Pending_CoversNewEditedAndDifferentModelPosts()
    {
        var post = await AddPostAsync("Original", "Some content.", "Ved");
        Assert.Equal([post.Id], await GetPendingAsync());

        await EmbedAsync(post, 1, 0);
        Assert.Empty(await GetPendingAsync());
        Assert.Equal([post.Id], await GetPendingAsync("newer-model"));

        // Renaming the author rewrites the post's search vector, but not its text.
        post.User!.FirstName = "Zachary";
        await Context.SaveChangesAsync();
        Assert.Empty(await GetPendingAsync());

        post.Title = "Renamed";
        await Context.SaveChangesAsync();
        Assert.Equal([post.Id], await GetPendingAsync());
    }

    [PostgresFact]
    public async Task Save_IgnoresPostsEditedOrDeletedSinceTheyWereRead()
    {
        var edited = await AddPostAsync("Original", "Some content.", "Ved");
        var deleted = await AddPostAsync("Deleted", "Some content.", "Ved");
        var embeddings = new PostEmbeddingRepository(Context);
        var pending = await embeddings.GetPendingAsync(Model, 10, CancellationToken.None);

        edited.Content = "Different content.";
        Context.BlogPosts.Remove(deleted);
        await Context.SaveChangesAsync();
        foreach (var post in pending)
            await embeddings.SaveAsync(post, Model, Vector(1, 0), CancellationToken.None);

        Assert.Equal([edited.Id], await GetPendingAsync());
    }

    [PostgresFact]
    public async Task DeletingAPost_DeletesItsEmbedding()
    {
        var source = await AddPostAsync("Cars", "Unrelated words.", "Ved");
        var other = await AddPostAsync("Automobiles", "Something else.", "James");
        await EmbedAsync(source, 1, 0);
        await EmbedAsync(other, 1, 0);

        Assert.True(await Repository.DeleteAsync(other.Id, other.UserId!));

        Assert.Empty(await GetRelatedAsync(source));
    }

    private async Task<IReadOnlyList<string>> GetRelatedAsync(BlogPost post, int take = 3)
    {
        var related = await Repository.GetRelatedAsync(post.Id, take);
        return related.Select(relatedPost => relatedPost.Title).ToList();
    }

    private async Task<IReadOnlyList<Guid>> GetPendingAsync(string model = Model)
    {
        var posts = await new PostEmbeddingRepository(Context)
            .GetPendingAsync(model, 10, CancellationToken.None);
        return posts.Select(post => post.Id).ToList();
    }

    private Task EmbedAsync(BlogPost post, float x, float y, string model = Model) =>
        new PostEmbeddingRepository(Context).SaveAsync(
            new PostToEmbed(post.Id, post.Title, post.Content),
            model,
            Vector(x, y),
            CancellationToken.None);

    private static float[] Vector(float x, float y)
    {
        var vector = new float[GeminiEmbeddingClient.Dimensions];
        vector[0] = x;
        vector[1] = y;
        return vector;
    }
}
