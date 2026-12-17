import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../config/api_config.dart';

class ApiService {
  static final ApiService _i = ApiService._();
  factory ApiService() => _i;

  final _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );
  late final Dio dio;
  Future<String?>? _refreshing;

  ApiService._() {
    dio = Dio(BaseOptions(
      baseUrl: ApiConfig.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      sendTimeout: const Duration(seconds: 10),
    ));
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        try {
          final token = await _storage.read(key: 'jwt');
          if (token != null) options.headers['Authorization'] = 'Bearer $token';
        } catch (_) {
          // Continue without credentials when secure storage is unavailable.
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        final request = error.requestOptions;
        final isAuthEndpoint = request.path.contains('/auth/login') ||
            request.path.contains('/auth/signup') ||
            request.path.contains('/auth/refresh') ||
            request.path.contains('/auth/logout');
        if (error.response?.statusCode != 401 ||
            request.extra['authRetry'] == true ||
            isAuthEndpoint) {
          handler.next(error);
          return;
        }

        try {
          final latestToken = await _storage.read(key: 'jwt');
          final failedToken = request.headers['Authorization'];
          if (latestToken != null && failedToken != 'Bearer $latestToken') {
            request.headers['Authorization'] = 'Bearer $latestToken';
            request.extra['authRetry'] = true;
            handler.resolve(await dio.fetch(request));
            return;
          }

          _refreshing ??= _refreshAccessToken();
          final newToken = await _refreshing;
          _refreshing = null;
          if (newToken == null) {
            await _clearTokens();
            handler.next(error);
            return;
          }
          request.headers['Authorization'] = 'Bearer $newToken';
          request.extra['authRetry'] = true;
          handler.resolve(await dio.fetch(request));
        } catch (_) {
          _refreshing = null;
          await _clearTokens();
          handler.next(error);
        }
      },
    ));
  }

  Future<void> _clearTokens() async {
    try {
      await _storage.delete(key: 'jwt');
      await _storage.delete(key: 'refresh_token');
    } catch (_) {
      // Best-effort cleanup when secure storage is unavailable.
    }
  }

  Future<String?> _refreshAccessToken() async {
    final refreshToken = await _storage.read(key: 'refresh_token');
    if (refreshToken == null) return null;
    final refreshDio = Dio(BaseOptions(
      baseUrl: ApiConfig.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
    ));
    final response = await refreshDio.post('/auth/refresh', data: {'refresh_token': refreshToken});
    final accessToken = response.data['access_token'];
    final nextRefreshToken = response.data['refresh_token'];
    if (accessToken is! String || nextRefreshToken is! String) return null;
    await _storage.write(key: 'jwt', value: accessToken);
    await _storage.write(key: 'refresh_token', value: nextRefreshToken);
    return accessToken;
  }
}
