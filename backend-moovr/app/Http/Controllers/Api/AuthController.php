<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\RefreshToken;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Carbon\Carbon;

class AuthController extends Controller
{
    protected int $accessTokenMinutes = 15; // short-lived access token
    protected int $refreshTokenDays = 30; // refresh token validity

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->only(['name', 'email', 'password']);
        $data['password'] = Hash::make($data['password']);

        $user = User::create($data);

        return response()->json(['user' => $user], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->input('email'))->first();
        if (! $user || ! Hash::check($request->input('password'), $user->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        // create short-lived personal access token
        $tokenResult = $user->createToken('access-token');
        $plainAccessToken = $tokenResult->plainTextToken;
        $tokenModel = $tokenResult->accessToken;
        $tokenModel->expires_at = Carbon::now()->addMinutes($this->accessTokenMinutes);
        $tokenModel->save();

        // create refresh token (rotate)
        $refreshPlain = Str::random(80);
        $hash = hash('sha256', $refreshPlain);
        $refresh = RefreshToken::create([
            'user_id' => $user->id,
            'token_hash' => $hash,
            'expires_at' => Carbon::now()->addDays($this->refreshTokenDays),
        ]);

        return response()->json([
            'access_token' => $plainAccessToken,
            'token_type' => 'Bearer',
            'expires_in' => $this->accessTokenMinutes * 60,
            'refresh_token' => $refreshPlain,
        ]);
    }

    public function refresh(Request $request): JsonResponse
    {
        $request->validate(['refresh_token' => 'required|string']);

        $incoming = $request->input('refresh_token');
        $hash = hash('sha256', $incoming);
        $record = RefreshToken::where('token_hash', $hash)->first();
        if (! $record || Carbon::now()->greaterThan($record->expires_at)) {
            return response()->json(['message' => 'Invalid or expired refresh token'], 401);
        }

        $user = $record->user;

        // revoke existing access tokens if desired, or keep them. Here we create new access token.
        $tokenResult = $user->createToken('access-token');
        $plainAccessToken = $tokenResult->plainTextToken;
        $tokenModel = $tokenResult->accessToken;
        $tokenModel->expires_at = Carbon::now()->addMinutes($this->accessTokenMinutes);
        $tokenModel->save();

        // rotate refresh token
        $record->delete();
        $newPlain = Str::random(80);
        RefreshToken::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $newPlain),
            'expires_at' => Carbon::now()->addDays($this->refreshTokenDays),
        ]);

        return response()->json([
            'access_token' => $plainAccessToken,
            'token_type' => 'Bearer',
            'expires_in' => $this->accessTokenMinutes * 60,
            'refresh_token' => $newPlain,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            // revoke current access token
            $request->user()->currentAccessToken()?->delete();
            // revoke all refresh tokens for this user
            RefreshToken::where('user_id', $user->id)->delete();
        }

        return response()->json(['message' => 'Logged out']);
    }
}
