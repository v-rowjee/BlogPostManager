using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.Tests.Repositories;

public class BlogPostSearchTests : PostgresTestBase
{
    [PostgresFact]
    public async Task Search_SortsByDate()
    {
        await AddPostAsync("In content", "All about a falcon.", "Ved", daysOld: 0);
        await AddPostAsync("The falcon", "Unrelated words.", "Ved", daysOld: 2);

        Assert.Equal(
            ["In content", "The falcon"],
            await SearchAsync("falcon"));
        Assert.Equal(
            ["The falcon", "In content"],
            await SearchAsync("falcon", oldestFirst: true));
    }

    [PostgresFact]
    public async Task Search_MatchesWordFormsAndUnfinishedLastWord()
    {
        await AddPostAsync("Running databases", "Unrelated words.", "Ved");

        Assert.Single(await SearchAsync("run database"));
        Assert.Single(await SearchAsync("running datab"));
    }

    [PostgresFact]
    public async Task Search_RequiresEveryWordAcrossTitleAuthorAndContent()
    {
        await AddPostAsync("Docker basics", "Containers and images.", "James");
        await AddPostAsync("Docker networking", "Bridges and hosts.", "Ved");

        Assert.Equal(["Docker basics"], await SearchAsync("james docker containers"));
    }

    [PostgresFact]
    public async Task Search_FindsAuthorWhoseNameIsAStopWord()
    {
        await AddPostAsync("First story", "Unrelated words.", "Will");
        await AddPostAsync("Second story", "Unrelated words.", "Ved");

        Assert.Equal(["First story"], await SearchAsync("will"));
    }

    [PostgresFact]
    public async Task Search_FallsBackToSimilarTitlesAndAuthorsForTypos()
    {
        await AddPostAsync("Getting started with Docker", "Unrelated words.", "Ved");
        await AddPostAsync("Gardening", "Unrelated words.", "Priyanka");

        Assert.Equal(["Getting started with Docker"], await SearchAsync("dockr"));
        Assert.Equal(["Gardening"], await SearchAsync("priynka"));
        Assert.Empty(await SearchAsync("garlic"));
    }

    [PostgresFact]
    public async Task Search_DoesNotAddSimilarPostsWhenThereAreExactMatches()
    {
        await AddPostAsync("Kubernetes", "Unrelated words.", "Ved");
        await AddPostAsync("Kuberntes", "Unrelated words.", "Ved");

        Assert.Equal(["Kubernetes"], await SearchAsync("kubernetes"));
    }

    [PostgresFact]
    public async Task Search_FollowsChangesToPostAndAuthorName()
    {
        var post = await AddPostAsync("Original", "Unrelated words.", "Ved");

        post.Title = "Renamed";
        await Repository.UpdateAsync(post, post.UserId!);
        Assert.Single(await SearchAsync("renamed"));
        Assert.Empty(await SearchAsync("original"));

        var author = await Context.Users.SingleAsync();
        author.FirstName = "Zachary";
        await Context.SaveChangesAsync();
        Assert.Single(await SearchAsync("zachary"));
    }

    [PostgresFact]
    public async Task Search_PagesThroughMatchesAndIncludesAuthor()
    {
        for (var index = 0; index < 11; index++)
            await AddPostAsync($"Falcon {index}", "Unrelated words.", "Ved", index);

        var (posts, totalCount) = await Repository.GetPageAsync(
            10, 10, "falcon", false);

        var post = Assert.Single(posts);
        Assert.Equal("Falcon 10", post.Title);
        Assert.Equal("Ved", post.User?.FirstName);
        Assert.Equal(11, totalCount);
    }

    [PostgresFact]
    public async Task Search_AcceptsPunctuationAndQuerySyntax()
    {
        await AddPostAsync("Using node.js and e-mail", "Unrelated words.", "Ved");

        Assert.Single(await SearchAsync("node.js"));
        Assert.Single(await SearchAsync("node e-mail"));
        foreach (var search in new[]
                 {
                     "'", "\\", "a & | !b", "(((", ":*", "<->", "it's 'x", "e-mail x-y",
                     "\"a b\" -c or d", "https://a.b/c?d=e", "%", "🎉", "the"
                 })
        {
            await SearchAsync(search);
        }
    }

    private async Task<IReadOnlyList<string>> SearchAsync(
        string search,
        bool oldestFirst = false)
    {
        var (posts, _) = await Repository.GetPageAsync(0, 10, search, oldestFirst);
        return posts.Select(post => post.Title).ToList();
    }
}
