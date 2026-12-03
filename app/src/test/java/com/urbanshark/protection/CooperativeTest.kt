package com.urbanshark.protection
import org.junit.Assert.*
import org.junit.Test
class CooperativeTest {
    @Test fun controlledFixture() { assertTrue(runCooperativeProbe()) }
    @Test fun preservesOrder() { val input = listOf(FeedItem("a",false),FeedItem("s",true),FeedItem("b",false)); assertEquals(listOf("a","b"),filterAuthorizedFeed(input,true).map { it.id }); assertEquals(input,filterAuthorizedFeed(input,false)) }
}
