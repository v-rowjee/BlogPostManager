using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BlogPostManager.DataAccess.Migrations
{
    /// <summary>
    /// Adds weighted full-text search to blog posts, and pg_trgm for the typo fallback.
    /// SearchVector is deliberately not mapped in the EF model, so that loading a post
    /// does not also load its search index data.
    /// </summary>
    public partial class AddBlogPostFullTextSearch : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                CREATE EXTENSION IF NOT EXISTS pg_trgm;

                ALTER TABLE "BlogPosts" ADD "SearchVector" tsvector;
                """);

            // A trigger rather than a generated column, because the author's name is in
            // another table. Names are also indexed with the 'simple' configuration, as
            // 'english' discards names that are stop words, such as "Will".
            migrationBuilder.Sql(
                """
                CREATE FUNCTION blog_posts_set_search_vector() RETURNS trigger
                LANGUAGE plpgsql AS $$
                DECLARE
                    author text := (
                        SELECT u."FirstName" FROM "AspNetUsers" u WHERE u."Id" = NEW."UserId");
                BEGIN
                    NEW."SearchVector" :=
                        setweight(to_tsvector('english', NEW."Title"), 'A') ||
                        setweight(to_tsvector('english', coalesce(author, '')), 'B') ||
                        setweight(to_tsvector('simple', coalesce(author, '')), 'B') ||
                        setweight(to_tsvector('english', NEW."Content"), 'C');
                    RETURN NEW;
                END;
                $$;

                CREATE TRIGGER "TR_BlogPosts_SearchVector"
                BEFORE INSERT OR UPDATE OF "Title", "Content", "UserId" ON "BlogPosts"
                FOR EACH ROW EXECUTE FUNCTION blog_posts_set_search_vector();
                """);

            // Assigning UserId to itself fires the trigger above for the author's posts.
            migrationBuilder.Sql(
                """
                CREATE FUNCTION blog_posts_refresh_author() RETURNS trigger
                LANGUAGE plpgsql AS $$
                BEGIN
                    UPDATE "BlogPosts" SET "UserId" = "UserId" WHERE "UserId" = NEW."Id";
                    RETURN NULL;
                END;
                $$;

                CREATE TRIGGER "TR_AspNetUsers_BlogPostAuthor"
                AFTER UPDATE OF "FirstName" ON "AspNetUsers"
                FOR EACH ROW WHEN (OLD."FirstName" IS DISTINCT FROM NEW."FirstName")
                EXECUTE FUNCTION blog_posts_refresh_author();
                """);

            // Index the existing posts.
            migrationBuilder.Sql(
                """
                UPDATE "BlogPosts" SET "Title" = "Title";

                CREATE INDEX "IX_BlogPosts_SearchVector" ON "BlogPosts" USING gin ("SearchVector");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // pg_trgm is left installed, as it may have existed before this migration.
            migrationBuilder.Sql(
                """
                DROP TRIGGER "TR_AspNetUsers_BlogPostAuthor" ON "AspNetUsers";
                DROP FUNCTION blog_posts_refresh_author();
                DROP TRIGGER "TR_BlogPosts_SearchVector" ON "BlogPosts";
                DROP FUNCTION blog_posts_set_search_vector();
                ALTER TABLE "BlogPosts" DROP COLUMN "SearchVector";
                """);
        }
    }
}
