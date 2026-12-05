import '../../../core/constants/api_endpoints.dart';
import '../../../core/network/api_response.dart';
import '../../../core/network/dio_client.dart';
import '../../models/user_model.dart';

class UserRemoteDataSource {
  const UserRemoteDataSource(this._client);

  final DioClient _client;

  Future<UserModel> getProfile() async {
    final res = await _client.get(ApiEndpoints.userProfile);
    return ApiResponse.parse(
      res.data,
      (json) => UserModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<UserModel> updateProfile({
    String? name,
    String? currency,
    String? avatarUrl,
  }) async {
    final res = await _client.patch(
      ApiEndpoints.userProfile,
      data: {'name': ?name, 'currency': ?currency, 'avatarUrl': ?avatarUrl},
    );
    return ApiResponse.parse(
      res.data,
      (json) => UserModel.fromJson(json as Map<String, dynamic>),
    ).data;
  }

  Future<void> deleteAccount() async {
    await _client.delete(ApiEndpoints.deleteAccount);
  }
}
