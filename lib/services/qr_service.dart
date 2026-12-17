import 'api_service.dart';

class QRService {
  final _dio = ApiService().dio;

  Future<Map<String, dynamic>> generate({String scope = 'all'}) async {
    final res = await _dio.post('/qr/generate',
        queryParameters: {'scope': scope, 'expiry_minutes': 5});
    return res.data;
  }

  Future<Map<String, dynamic>> redeem(String rawToken) async {
    final res = await _dio.post('/qr/redeem', data: {'token': rawToken});
    return Map<String, dynamic>.from(res.data);
  }

  Future<void> revoke(String tokenId) => _dio.post('/qr/revoke/$tokenId');
}
