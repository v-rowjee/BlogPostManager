
using System.Security.Claims;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace BlogPostManager.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IAuthService authService,
        ILogger<AuthController> logger)
    {
        _authService = authService;
        _logger = logger;
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(
        [FromBody] RegisterDto dto)
    {
        var result = await _authService.RegisterAsync(dto);

        if (result is null)
        {
            return BadRequest(new
            {
                message = "Registration could not be completed. Check your details or use another email."
            });
        }

        _logger.LogInformation(
            "New user registered with ID {UserId}.",
            result.UserId);

        return Ok(result);
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(
        [FromBody] LoginDto dto)
    {
        var result = await _authService.LoginAsync(dto);

        if (result is null)
        {
            _logger.LogWarning(
                "Login attempt failed for email {Email}.",
                dto.Email);

            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        _logger.LogInformation(
            "User {UserId} logged in successfully.",
            result.UserId);

        return Ok(result);
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("google")]
    public async Task<ActionResult<AuthResponseDto>> GoogleLogin(
        [FromBody] GoogleSignInDto dto)
    {
        var result = await _authService.GoogleLoginAsync(dto.Credential);

        if (result is null)
        {
            return Unauthorized(new
            {
                message = "Google sign-in could not be verified."
            });
        }

        _logger.LogInformation(
            "User {UserId} signed in with Google.",
            result.UserId);

        return Ok(result);
    }

    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponseDto>> Refresh(
        [FromBody] RefreshTokenRequestDto dto)
    {
        var result = await _authService.RefreshAsync(
            dto.UserId,
            dto.RefreshToken);

        if (result is null)
        {
            return Unauthorized(new
            {
                message = "Refresh token is invalid or expired."
            });
        }

        return Ok(result);
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        return Ok(new
        {
            UserId = User.FindFirstValue(ClaimTypes.NameIdentifier),
            Email = User.FindFirstValue(ClaimTypes.Email)
        });
    }
}
