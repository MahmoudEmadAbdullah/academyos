const PLATFORM_EVENTS = `
  query PlatformEvents($input: ApiFindPlatformEventsInput) {
    platformEvents(input: $input) {
      success
      message
      data {
        _id
        recordType
        type
        actor { kind id name }
        entity { kind id }
        occurredAt
        path
        source
        device
        value
        term
        amountMinor
        currency
        code
        ok
        repeat
        operation {
          area account subject context reason owner support
          changes { field before after }
        }
      }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`

export default PLATFORM_EVENTS;
