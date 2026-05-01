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
          // If secure storage fails, proceed without token
        }
        handler.next(options);
      },
      onError: (error, handler) {
        // Ensure errors are always resolved, never left hanging
        handler.next(error);
      },
    ));
  }
}
