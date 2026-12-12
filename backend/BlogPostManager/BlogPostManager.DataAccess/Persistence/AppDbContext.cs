
using BlogPostManager.Business.Entities;
using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.DataAccess.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<BlogPost> BlogPosts => Set<BlogPost>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<BlogPost>(entity =>
        {
            entity.HasKey(post => post.Id);

            entity.Property(post => post.Title)
                .IsRequired()
                .HasMaxLength(200);

            entity.Property(post => post.Content)
                .IsRequired();

            entity.Property(post => post.Author)
                .IsRequired()
                .HasMaxLength(100);

            entity.Property(post => post.CreatedAt)
                .IsRequired();

            entity.HasIndex(post => post.CreatedAt);
        });
    }
}
