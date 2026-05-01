import 'package:dio/dio.dart';
import 'api_service.dart';

class RecordsService {
  final _dio = ApiService().dio;

  Future<List<dynamic>> getRecords({int limit = 50}) async {
    final res = await _dio.get('/records', queryParameters: {'limit': limit});
    if (res.data is List) return res.data as List<dynamic>;
    if (res.data is Map && res.data.containsKey('records')) return res.data['records'] as List<dynamic>;
    return [];
  }

  Future<Map<String, dynamic>> getRecord(String id) async {
    final res = await _dio.get('/records/$id');
    return res.data;
  }

  Future<Map<String, dynamic>?> uploadImage(List<int> bytes, String filename) async {
    final form = FormData.fromMap({
      'file': MultipartFile.fromBytes(bytes, filename: filename,
          contentType: DioMediaType('image', 'jpeg')),
    });
    final res = await _dio.post('/ocr/upload', data: form);
    return res.data;
  }

  Future<void> addRecord(Map<String, dynamic> data) async {
    await _dio.post('/records', data: data);
  }
}
