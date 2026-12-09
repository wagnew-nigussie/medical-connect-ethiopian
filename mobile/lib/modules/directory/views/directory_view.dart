import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

import '../../../core/constants/endpoints.dart';
import '../../../core/network/dio_client.dart';

class DirectoryView extends StatefulWidget {
  const DirectoryView({super.key});

  @override
  State<DirectoryView> createState() => _DirectoryViewState();
}

class _DirectoryViewState extends State<DirectoryView> {
  List<dynamic> _items = [];
  bool _loading = true;
  String _query = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final response = await DioClient.dio.get(
        AppEndpoints.facilities,
        queryParameters: {'page': 1, 'limit': 50},
      );
      final data = response.data['data'];
      setState(() {
        _items = data is Map ? List<dynamic>.from(data['items'] ?? data['facilities'] ?? []) : List<dynamic>.from(data ?? []);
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
    final visible = _items.where((item) {
      final name = '${item['name'] ?? ''} ${item['address'] ?? ''}'.toLowerCase();
      return name.contains(_query.toLowerCase());
    }).toList();

    return SafeArea(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
            child: Text('Care directory', style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: SearchBar(
              hintText: 'Search facilities',
              leading: const Icon(Icons.search),
              onChanged: (value) => setState(() => _query = value),
            ),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : visible.isEmpty
                      ? ListView(
                          children: const [
                            SizedBox(height: 120),
                            Center(
                              child: Column(
                                children: [
                                  Icon(Icons.location_off_outlined, size: 48),
                                  SizedBox(height: 12),
                                  Text('No facilities found'),
                                ],
                              ),
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
                          itemCount: visible.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (_, index) {
                            final item = visible[index] as Map;
                            return Card(
                              margin: EdgeInsets.zero,
                              child: ListTile(
                                contentPadding: const EdgeInsets.all(12),
                                leading: CircleAvatar(
                                  backgroundColor: theme.colorScheme.primaryContainer,
                                  child: Icon(Icons.local_hospital, color: theme.colorScheme.primary),
                                ),
                                title: Text(item['name']?.toString() ?? 'Medical facility', style: const TextStyle(fontWeight: FontWeight.w800)),
                                subtitle: Text(item['address']?.toString() ?? 'Address unavailable'),
                                trailing: const Icon(Icons.chevron_right),
                                onTap: () => showModalBottomSheet(
                                  context: context,
                                  showDragHandle: true,
                                  builder: (_) => Padding(
                                    padding: const EdgeInsets.all(20),
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(item['name']?.toString() ?? 'Facility', style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                                        const SizedBox(height: 8),
                                        Text(item['address']?.toString() ?? ''),
                                        const SizedBox(height: 20),
                                        SizedBox(
                                          width: double.infinity,
                                          child: FilledButton.icon(
                                            onPressed: () => Navigator.pop(context),
                                            icon: const Icon(Icons.calendar_month),
                                            label: const Text('View appointments'),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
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
