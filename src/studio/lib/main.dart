import 'package:flutter/material.dart';

import 'pages/candidates_page.dart';
import 'pages/standard_page.dart';

void main() => runApp(const StudioApp());

/// 量潮招聘工作台：考核者视角，第一版只服务量潮。
/// 与求职者端 Lite 是同一套数据的两个视角——字段同构、权限不同。
class StudioApp extends StatelessWidget {
  const StudioApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '量潮招聘工作台',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF4F46E5)),
      ),
      home: const StudioHome(),
    );
  }
}

class StudioHome extends StatefulWidget {
  const StudioHome({super.key});

  @override
  State<StudioHome> createState() => _StudioHomeState();
}

class _StudioHomeState extends State<StudioHome> {
  int _index = 0;

  static const _pages = [StandardPage(), CandidatesPage()];

  static const _destinations = [
    (icon: Icons.rule_outlined, selectedIcon: Icons.rule, label: '考核标准'),
    (icon: Icons.people_outline, selectedIcon: Icons.people, label: '候选人'),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('量潮招聘工作台'),
        centerTitle: true,
      ),
      body: _pages[_index],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: [
          for (final d in _destinations)
            NavigationDestination(
              icon: Icon(d.icon),
              selectedIcon: Icon(d.selectedIcon),
              label: d.label,
            ),
        ],
      ),
    );
  }
}
