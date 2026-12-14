namespace BlogPostManager.Business.Enums;

public enum BlogPostSort
{
    Latest,
    Oldest,

    /// <summary>Best match first. Same as <see cref="Latest"/> when there is no search term.</summary>
    Relevance
}
