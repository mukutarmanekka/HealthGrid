import 'api_service.dart';

class QRService {
  final _dio = ApiService().dio;

  Future<Map<String, dynamic>> generate({String scope = 'all'}) async {
    final res = await _dio.post('/qr/generate',
        queryParameters: {'scope': scope, 'expiry_minutes': 300});
    return res.data;
  }

  Future<void> revoke(String tokenId) => _dio.post('/qr/revoke/$tokenId');
}
