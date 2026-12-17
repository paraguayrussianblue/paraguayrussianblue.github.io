---
title: "글 작성 가이드: 이 블로그에서 쓸 수 있는 문법 총정리"
description: "새 글 만들기부터 front matter, 코드 블록, 콜아웃, 이미지까지. 이 블로그의 Markdown 사용법을 한곳에 정리했습니다."
date: 2026-12-12
category: Essay
tags: [Markdown, 블로그]
---

이 글은 블로그를 운영하면서 참고할 **사용 설명서**이자 본문 스타일이 어떻게 보이는지 확인하는 견본입니다.

## 새 글 만들기

터미널에서 아래 명령을 실행하면 오늘 날짜로 글 파일이 만들어집니다.

```bash
npm run new -- jpa-n-plus-one "JPA N+1 문제 정리"
# → content/posts/2026-12-12-jpa-n-plus-one.md

npm run new -- my-post "이미지가 있는 글" --folder
# → content/posts/2026-12-12-my-post/index.md (같은 폴더에 이미지 보관)

npm run new -- tcp-congestion "TCP 혼잡 제어" --in CS/NT
# → content/posts/CS/NT/2026-12-12-tcp-congestion.md (category: CS, subcategory: 네트워크 자동 입력)
```

글은 `content/posts/<카테고리>/<하위 카테고리>/` 폴더로 나눠 보관합니다. 폴더는 정리용일 뿐이라 글 주소(`/posts/<slug>/`)는 바뀌지 않고, 실제 분류는 front matter의 `category`, `subcategory`로 정해집니다. CS의 하위 폴더는 약어를 씁니다: `DS`(자료구조), `OS`(운영체제), `AG`(알고리즘), `DB`(데이터베이스), `NT`(네트워크). 폴더 위치와 front matter가 다르면 빌드할 때 경고가 나옵니다.

작성하는 동안 `npm run dev`를 실행하고 `http://localhost:4000`을 열어 두면, 파일을 저장할 때마다 브라우저가 자동으로 새로고침됩니다.

## Front matter

글 맨 위 `---` 사이에는 글의 정보를 YAML로 적습니다.

```yaml title="front matter"
---
title: "글 제목"           # 필수
description: "한두 문장 요약" # 목록, 검색, 공유 미리보기에 사용
date: 2026-12-12          # 필수 (파일명에 날짜가 있으면 생략 가능)
updated: 2026-12-20       # 선택: 수정일
category: CS              # 하나만: CS, Essay, Web, Project
subcategory: 데이터베이스   # 선택: 하위 카테고리 (CS 글에서 사용)
tags: [Spring, JPA]       # 여러 개: 카테고리 이름과 겹치지 않는 기술/키워드
thumbnail: ./cover.png    # 선택: 카드와 글 상단 이미지
draft: true               # 선택: 배포에서 제외 (dev 서버에서는 보임)
---
```

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `title` | 예 | 글 제목 |
| `date` | 예 | `YYYY-MM-DD` 또는 `YYYY-MM-DD HH:mm` |
| `description` | 아니오 | 없으면 본문 앞부분을 잘라 씁니다 |
| `category` | 아니오 | 없으면 `기타` |
| `subcategory` | 아니오 | 하위 카테고리. 글 목록에서 카테고리를 고르면 하위 카테고리별로 모아 볼 수 있습니다 |
| `tags` | 아니오 | 글 목록에서 태그별로 모아 볼 수 있습니다 |
| `thumbnail` | 아니오 | 없으면 카테고리 색으로 커버를 그립니다 |

> [!TIP]
> 카테고리 색과 아이콘, 순서, 하위 카테고리 목록은 `site.config.js`의 `categories`에서 정할 수 있습니다.

## 제목과 목차

본문에서는 `##`(h2)와 `###`(h3)를 사용하세요. 이 두 단계의 제목은 자동으로 **목차**에 들어가고, 넓은 화면에서는 오른쪽에 목차가 따라다닙니다. 제목에 마우스를 올리면 나타나는 `#`을 누르면 섹션 링크가 복사됩니다.

### 세 번째 단계 제목

h3는 목차에서 한 단계 들여 쓰입니다.

## 텍스트

**굵게**, *기울임*, ~~취소선~~, `인라인 코드`, [링크](https://developer.mozilla.org/ko/), 키보드 입력 <kbd>⌘</kbd> + <kbd>K</kbd>, <mark>형광펜</mark>을 쓸 수 있습니다.

- 순서 없는 목록
  - 중첩된 목록
- 두 번째 항목

1. 순서 있는 목록
2. 두 번째 단계
3. 세 번째 단계

> 일반 인용문은 이렇게 보입니다. 다른 사람의 말이나 문서를 인용할 때 사용하세요.

## 코드 블록

언어 이름을 적으면 Xcode 테마 색으로 하이라이트되고, 오른쪽 위에 **복사** 버튼이 생깁니다. `title="..."`로 파일 이름을 표시할 수 있습니다.

```java title="OrderService.java"
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;

    @Transactional(readOnly = true)
    public List<OrderResponse> findOrders(Long memberId) {
        // fetch join 으로 N+1 문제를 피한다
        return orderRepository.findAllWithItems(memberId).stream()
                .map(OrderResponse::from)
                .toList();
    }
}
```

```kotlin
data class User(val id: Long, val name: String)

fun main() {
    val users = listOf(User(1, "Kim"), User(2, "Lee"))
    println(users.filter { it.id > 1 }.map { it.name })
}
```

```typescript
type Post = { title: string; tags: string[] };

export function byTag(posts: Post[], tag: string): Post[] {
  return posts.filter((post) => post.tags.includes(tag));
}
```

```sql
SELECT m.name, COUNT(o.id) AS order_count
FROM member m
LEFT JOIN orders o ON o.member_id = m.id
GROUP BY m.id, m.name
HAVING COUNT(o.id) > 3;
```

```diff
- const total = items.reduce((sum, item) => sum + item.price, 0);
+ const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
```

## 콜아웃

GitHub와 같은 문법(`> [!NOTE]`)으로 다섯 종류의 콜아웃을 쓸 수 있습니다. 마커 뒤에 글을 쓰면 그 글이 제목이 됩니다.

> [!NOTE]
> 참고할 만한 부가 정보입니다.

> [!TIP]
> 알아 두면 좋은 팁입니다.

> [!IMPORTANT]
> 꼭 알아야 하는 핵심 정보입니다.

> [!WARNING]
> 문제가 생길 수 있어 주의가 필요한 내용입니다.

> [!CAUTION] 운영 DB에서 실행하지 마세요
> 되돌릴 수 없는 위험한 작업을 경고합니다.

## 이미지

폴더형 글(`폴더/index.md`)이라면 이미지를 같은 폴더에 두고 상대 경로로 넣습니다. 이미지만 있는 문단은 캡션이 달린 그림이 되고, 큰따옴표 안의 글이 캡션이 됩니다.

```markdown
![빌드 과정 다이어그램](./build-pipeline.svg "글이 배포되기까지의 과정")
```

![빌드 과정 다이어그램](./build-pipeline.svg "글이 배포되기까지의 과정")

## 접기

HTML도 그대로 쓸 수 있습니다. 긴 로그나 부가 설명은 접어 두세요.

<details>
<summary>에러 로그 펼쳐 보기</summary>

```text
org.hibernate.LazyInitializationException: could not initialize proxy - no Session
```

</details>


