using System.Security.Claims;
using System.Text.Json;
using BlogPostManager.API.Controllers;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;

namespace BlogPostManager.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _service = new();
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _controller = new AuthController(
            _service.Object,
            Mock.Of<ILogger<AuthController>>());
    }

    [Fact]
    public async Task Register_WhenServiceSucceeds_ReturnsOkResponse()
    {
        var dto = new RegisterDto { Email = "writer@example.com" };
        var response = new AuthResponseDto
        {
            UserId = "user-1",
            Email = dto.Email
        };
        _service.Setup(service => service.RegisterAsync(dto))
            .ReturnsAsync(response);

        var result = await _controller.Register(dto);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
    }

    [Fact]
    public async Task Register_WhenServiceFails_ReturnsBadRequest()
    {
        var dto = new RegisterDto { Email = "writer@example.com" };
        _service.Setup(service => service.RegisterAsync(dto))
            .ReturnsAsync((AuthResponseDto?)null);

        var result = await _controller.Register(dto);

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }

    [Fact]
    public async Task Login_WhenCredentialsAreValid_ReturnsOkResponse()
    {
        var dto = new LoginDto
        {
            Email = "writer@example.com",
            Password = "Password1!"
        };
        var response = new AuthResponseDto { UserId = "user-1", Email = dto.Email };
        _service.Setup(service => service.LoginAsync(dto))
            .ReturnsAsync(response);

        var result = await _controller.Login(dto);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
    }

    [Fact]
    public async Task Login_WhenCredentialsAreInvalid_ReturnsUnauthorized()
    {
        var dto = new LoginDto
        {
            Email = "writer@example.com",
            Password = "wrong-password"
        };
        _service.Setup(service => service.LoginAsync(dto))
            .ReturnsAsync((AuthResponseDto?)null);

        var result = await _controller.Login(dto);

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }

    [Fact]
    public async Task GoogleLogin_WhenCredentialIsValid_ReturnsOkResponse()
    {
        var dto = new GoogleSignInDto { Credential = "google-credential" };
        var response = new AuthResponseDto
        {
            UserId = "user-1",
            Email = "writer@example.com"
        };
        _service.Setup(service => service.GoogleLoginAsync(dto.Credential))
            .ReturnsAsync(response);

        var result = await _controller.GoogleLogin(dto);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
    }

    [Fact]
    public async Task GoogleLogin_WhenCredentialIsInvalid_ReturnsUnauthorized()
    {
        var dto = new GoogleSignInDto { Credential = "invalid-credential" };
        _service.Setup(service => service.GoogleLoginAsync(dto.Credential))
            .ReturnsAsync((AuthResponseDto?)null);

        var result = await _controller.GoogleLogin(dto);

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }

    [Fact]
    public async Task Refresh_WhenTokenIsValid_ReturnsOkResponse()
    {
        var dto = new RefreshTokenRequestDto
        {
            UserId = "user-1",
            RefreshToken = "valid-token"
        };
        var response = new AuthResponseDto { UserId = dto.UserId };
        _service.Setup(service => service.RefreshAsync(dto.UserId, dto.RefreshToken))
            .ReturnsAsync(response);

        var result = await _controller.Refresh(dto);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
    }

    [Fact]
    public async Task Refresh_WhenTokenIsInvalid_ReturnsUnauthorized()
    {
        var dto = new RefreshTokenRequestDto
        {
            UserId = "user-1",
            RefreshToken = "invalid-token"
        };
        _service.Setup(service => service.RefreshAsync(dto.UserId, dto.RefreshToken))
            .ReturnsAsync((AuthResponseDto?)null);

        var result = await _controller.Refresh(dto);

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }

    [Fact]
    public void GetCurrentUser_ReturnsClaimsFromAuthenticatedPrincipal()
    {
        var identity = new ClaimsIdentity(
            new[]
            {
                new Claim(ClaimTypes.NameIdentifier, "user-1"),
                new Claim(ClaimTypes.Email, "writer@example.com")
            },
            "Test");
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(identity)
            }
        };

        var result = _controller.GetCurrentUser();

        var ok = Assert.IsType<OkObjectResult>(result);
        using var json = JsonDocument.Parse(JsonSerializer.Serialize(ok.Value));
        Assert.Equal("user-1", json.RootElement.GetProperty("UserId").GetString());
        Assert.Equal("writer@example.com", json.RootElement.GetProperty("Email").GetString());
    }
}
