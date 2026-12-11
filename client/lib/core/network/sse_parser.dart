import 'dart:convert';

class SseEvent {
  const SseEvent({required this.event, required this.data});

  final String event;
  final String data;
}

Stream<SseEvent> parseSseEvents(Stream<List<int>> bytes) async* {
  var eventName = 'message';
  final dataLines = <String>[];

  await for (final line
      in utf8.decoder.bind(bytes).transform(const LineSplitter())) {
    if (line.isEmpty) {
      if (dataLines.isNotEmpty) {
        yield SseEvent(event: eventName, data: dataLines.join('\n'));
      }
      eventName = 'message';
      dataLines.clear();
      continue;
    }

    if (line.startsWith(':')) continue;
    final separator = line.indexOf(':');
    final field = separator < 0 ? line : line.substring(0, separator);
    var value = separator < 0 ? '' : line.substring(separator + 1);
    if (value.startsWith(' ')) value = value.substring(1);

    if (field == 'event') {
      eventName = value;
    } else if (field == 'data') {
      dataLines.add(value);
    }
  }

  if (dataLines.isNotEmpty) {
    yield SseEvent(event: eventName, data: dataLines.join('\n'));
  }
}
