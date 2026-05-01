import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'api_service.dart';

class AuthService {
  final _dio = ApiService().dio;
  final _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  Future<void> login(String identifier, String password) async {
    final res = await _dio.post('/auth/login', data: {
      'identifier': identifier,
      'password': password,
    });
    final token = res.data['access_token'];
    if (token != null) {
      await _storage.write(key: 'jwt', value: token);
    }
  }

  Future<void> signup(Map<String, dynamic> data) async {
    final res = await _dio.post('/auth/signup', data: data);
    final token = res.data['access_token'];
    if (token != null) {
      await _storage.write(key: 'jwt', value: token);
    }
  }

  Future<void> logout() async {
    try {
      await _storage.deleteAll();
    } catch (e) {
      debugPrint('Logout storage error: $e');
    }
  }

  Future<bool> isLoggedIn() async {
    try {
      return await _storage.read(key: 'jwt') != null;
    } catch (e) {
      return false;
    }
  }
}
