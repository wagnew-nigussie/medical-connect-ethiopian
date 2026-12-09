import 'package:dio/dio.dart';
import 'package:flutter/material.dart';

import '../../../core/constants/endpoints.dart';
import '../../../core/network/dio_client.dart';

class AppointmentsView extends StatefulWidget {
  const AppointmentsView({super.key});

  @override
  State<AppointmentsView> createState() => _AppointmentsViewState();
}

class _AppointmentsViewState extends State<AppointmentsView> {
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
      final response = await DioClient.dio.get(AppEndpoints.appointments);
      final data = response.data['data'];
      setState(() {
        _items = data is Map
            ? List<dynamic>.from(data['items'] ?? data['appointments'] ?? [])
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
            child: Row(
              children: [
                Expanded(
                  child: Text('Appointments', style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                ),
                IconButton.filledTonal(onPressed: _load, icon: const Icon(Icons.refresh)),
              ],
            ),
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
                                  Icon(Icons.event_available_outlined, size: 48),
                                  SizedBox(height: 12),
                                  Text('No appointments yet'),
                                ],
                              ),
                            ),
                          ],
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
                          itemCount: _items.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (_, index) {
                            final item = _items[index] as Map;
                            final status = item['status']?.toString() ?? 'pending';
                            return Card(
                              margin: EdgeInsets.zero,
                              child: ListTile(
                                contentPadding: const EdgeInsets.all(12),
                                leading: CircleAvatar(
                                  backgroundColor: theme.colorScheme.secondaryContainer,
                                  child: const Icon(Icons.calendar_month),
                                ),
                                title: Text(item['doctor_name']?.toString() ?? item['facility_name']?.toString() ?? 'Appointment', style: const TextStyle(fontWeight: FontWeight.w800)),
                                subtitle: Text(item['start_at']?.toString() ?? 'Time pending'),
                                trailing: Chip(
                                  label: Text(status, style: const TextStyle(fontSize: 12)),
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
