import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:frontend/core/network/sse_parser.dart';


void main() {
  test('parses SSE frames split across byte chunks', () async {
    final chunks = Stream<List<int>>.fromIterable([
      utf8.encode('event: sta'),
      utf8.encode('tus\r\ndata: {"message":'),
      utf8.encode('"Searching your transactions..."}\r\n\r\n'),
      utf8.encode('event: complete\ndata: {"data":{"conversationId":"c1"}}'),
    ]);

    final events = await parseSseEvents(chunks).toList();

    expect(events, hasLength(2));
    expect(events[0].event, 'status');
    expect(jsonDecode(events[0].data), {
      'message': 'Searching your transactions...',
    });
    expect(events[1].event, 'complete');
    expect(jsonDecode(events[1].data), {
      'data': {'conversationId': 'c1'},
    });
  });
}
