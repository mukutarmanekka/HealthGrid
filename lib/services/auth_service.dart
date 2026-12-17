import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'api_service.dart';

class AuthService {
  final _dio = ApiService().dio;
  final _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  Future<void> _storeTokens(Map<String, dynamic> data) async {
    final accessToken = data['access_token'];
    final refreshToken = data['refresh_token'];
    if (accessToken is String && refreshToken is String) {
      await _storage.write(key: 'jwt', value: accessToken);
      await _storage.write(key: 'refresh_token', value: refreshToken);
    }
  }

  Future<void> login(String identifier, String password) async {
    final res = await _dio.post('/auth/login', data: {
      'identifier': identifier,
      'password': password,
    });
    await _storeTokens(Map<String, dynamic>.from(res.data));
  }

  Future<void> signup(Map<String, dynamic> data) async {
    final res = await _dio.post('/auth/signup', data: data);
    await _storeTokens(Map<String, dynamic>.from(res.data));
  }

  Future<void> logout() async {
    try {
      final refreshToken = await _storage.read(key: 'refresh_token');
      if (refreshToken != null) {
        await _dio.post('/auth/logout', data: {'refresh_token': refreshToken});
      }
    } catch (_) {
      // Local credentials are still cleared if storage or the server fails.
    } finally {
      try {
        await _storage.deleteAll();
      } catch (_) {
        // Best-effort local cleanup.
      }
    }
  }

  Future<bool> isLoggedIn() async {
    try {
      return await _storage.read(key: 'jwt') != null &&
          await _storage.read(key: 'refresh_token') != null;
    } catch (_) {
      return false;
    }
  }
}
