import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

import '../../../core/constants/endpoints.dart';
import '../../../core/network/dio_client.dart';

class NotificationsView extends StatefulWidget {
  const NotificationsView({super.key});

  @override
  State<NotificationsView> createState() => _NotificationsViewState();
}

class _NotificationsViewState extends State<NotificationsView> {
  List<dynamic> _items = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final response = await DioClient.dio.get(AppEndpoints.notifications);
      final data = response.data['data'];
      setState(() {
        _items = data is Map
            ? List<dynamic>.from(data['items'] ?? data['notifications'] ?? [])
            : List<dynamic>.from(data ?? []);
      });
    } on DioException {
      setState(() => _items = const []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return SafeArea(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
            child: Text('Notifications', style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
          ),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : _items.isEmpty
                      ? ListView(
                          children: const [
                            SizedBox(height: 120),
                            Center(
                              child: Column(
                                children: [
                                  Icon(Icons.notifications_none, size: 48),
                                  SizedBox(height: 12),
                                  Text('You are all caught up'),
                                ],
                              ),
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
                          itemCount: _items.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 8),
                          itemBuilder: (_, index) {
                            final item = _items[index] as Map;
                            return Card(
                              margin: EdgeInsets.zero,
                              child: ListTile(
                                leading: CircleAvatar(
                                  backgroundColor: theme.colorScheme.primaryContainer,
                                  child: Icon(Icons.notifications, color: theme.colorScheme.primary),
                                ),
                                title: Text(item['title']?.toString() ?? 'Update', style: const TextStyle(fontWeight: FontWeight.w800)),
                                subtitle: Text(item['body']?.toString() ?? item['message']?.toString() ?? ''),
                              ),
                            );
                          },
                        ),
            ),
          ),
        ],
      ),
    );
  }
}
