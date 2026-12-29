import 'package:cs_design/cs_design.dart';

class ThreeBooks extends StatelessWidget {
  const ThreeBooks({super.key});

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: SizedBox(
      height: 172,
      child: Stack(
        alignment: Alignment.center,
        children: [
          for (final (id, title, dx, turn) in const [
            ('cs-c', 'Costs that stay still', -92.0, -.07),
            ('cs-g', 'Talking to customers', 92.0, .07),
            ('cs-a', 'Pricing with confidence', 0.0, 0.0),
          ])
            Transform.translate(
              offset: Offset(dx, dx == 0 ? 0 : 10),
              child: Transform.rotate(
                angle: turn,
                child: SizedBox(
                  width: 112,
                  child: BookCover(id: id, title: title),
                ),
              ),
            ),
        ],
      ),
    ),
  );
}
