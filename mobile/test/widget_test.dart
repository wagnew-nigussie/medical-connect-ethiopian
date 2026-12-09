import 'package:flutter_test/flutter_test.dart';
import 'package:medical_connect_ethiopia/app/app.dart';

void main() {
  testWidgets('App boots and shows splash', (tester) async {
    await tester.pumpWidget(const MedicalConnectApp());
    await tester.pump();
    expect(find.text('Medical Connect Ethiopia'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 900));
    expect(find.text('Medical Connect Ethiopia'), findsOneWidget);
  });
}